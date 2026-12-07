<template>
  <div class="app-container list-page invoice-entry-page invoice-detail-host" :class="{ 'is-modal-open': detailDialogVisible || invoiceDialogVisible }">
    <div class="form-fields-container list-query-panel" v-show="showSearch">
      <el-form :model="searchForm" ref="queryForm" size="small" :inline="true" class="query-form">
        <el-row :gutter="16" class="query-row-first">
          <el-col :span="24" class="query-row-first-inner">
            <el-input
              v-model="searchForm.billNo"
              placeholder="单号"
              clearable
              class="apply-query-input apply-query-field"
              @keyup.enter.native="onSearch"
            />
            <div class="query-select-wrapper more-search-select-wrap apply-query-field">
              <SelectWarehouse v-model="searchForm.warehouseId" />
            </div>
            <div class="query-select-wrapper more-search-select-wrap apply-query-field">
              <SelectSupplier v-model="searchForm.supplierId" />
            </div>
            <el-input
              v-model="searchForm.invoiceNumber"
              placeholder="发票号码"
              clearable
              class="apply-query-input apply-query-field"
              @keyup.enter.native="onSearch"
            />
            <div class="query-actions">
              <el-button type="primary" size="small" icon="el-icon-search" class="spd-btn spd-btn--primary" @click="onSearch">搜索</el-button>
              <el-button size="small" icon="el-icon-refresh" class="spd-btn spd-btn--secondary" @click="resetQuery">重置</el-button>
            </div>
          </el-col>
        </el-row>
        <el-row :gutter="16" class="query-row-second">
          <el-col :span="24" class="query-row-second-inner">
            <el-form-item class="query-item-inline query-item-date-range">
              <el-date-picker
                v-model="searchForm.beginDate"
                type="date"
                placeholder="起始日期"
                value-format="yyyy-MM-dd"
                clearable
                class="query-date-picker apply-query-date"
              />
              <span class="query-date-sep">至</span>
              <el-date-picker
                v-model="searchForm.endDate"
                type="date"
                placeholder="结束日期"
                value-format="yyyy-MM-dd"
                clearable
                class="query-date-picker apply-query-date"
              />
            </el-form-item>
            <el-form-item class="query-item-inline">
              <el-select v-model="searchForm.reviewStatus" placeholder="复核状态" clearable class="apply-query-field">
                <el-option label="已复核" value="已复核" />
                <el-option label="未复核" value="未复核" />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>
    </div>

    <el-row :gutter="0" class="mb8 list-toolbar">
      <div class="list-toolbar-left">
        <el-button type="primary" size="small" icon="el-icon-edit" class="spd-btn spd-btn--primary" @click="onInvoiceSupplement" :disabled="selectedRows.length === 0">发票补录</el-button>
        <el-button type="primary" size="small" icon="el-icon-circle-check" class="spd-btn spd-btn--primary" :loading="reviewing" @click="onReviewEntry">复核入库</el-button>
        <el-button size="small" icon="el-icon-upload2" class="spd-btn spd-btn--secondary" @click="onUploadPlatform">上传供应链平台</el-button>
        <el-button type="warning" size="small" icon="el-icon-download" class="spd-btn" @click="onExport">导出</el-button>
      </div>
      <div class="list-toolbar-right">
        <right-toolbar :showSearch.sync="showSearch" @queryTable="getList"></right-toolbar>
      </div>
    </el-row>

    <div class="apply-table-panel" ref="tablePanel">
      <el-table
        ref="applyMainTable"
        v-loading="loading"
        :data="tableData"
        class="table-compact apply-main-table"
        row-key="id"
        :row-class-name="applyMainRowClassName"
        :height="mainTableHeight"
        border
        stripe
        @selection-change="handleSelectionChange"
        @row-dblclick="handleMainRowDblclick"
      >
        <el-table-column type="selection" width="55" align="center" :reserve-selection="true" class-name="apply-select-col" />
        <el-table-column label="序号" width="55" align="center" class-name="apply-index-col" show-overflow-tooltip>
          <template slot-scope="scope">
            {{ (queryParams.pageNum - 1) * queryParams.pageSize + scope.$index + 1 }}
          </template>
        </el-table-column>
        <el-table-column label="单号" prop="billNo" min-width="150" align="left" header-align="center" show-overflow-tooltip resizable class-name="apply-col-billno" />
        <el-table-column
          label="仓库"
          min-width="120"
          align="left"
          header-align="center"
          show-overflow-tooltip
          resizable
          class-name="apply-col-warehouse"
        >
          <template slot-scope="scope">
            {{ (scope.row.warehouse && scope.row.warehouse.name) || scope.row.warehouseName || "--" }}
          </template>
        </el-table-column>
        <el-table-column
          label="供应商"
          prop="supplier.name"
          min-width="160"
          align="left"
          header-align="center"
          show-overflow-tooltip
          resizable
          sortable
          class-name="apply-col-supplier"
          :sort-method="(a, b) => sortByNested(a, b, 'supplier.name')"
        >
          <template slot-scope="scope">
            {{ (scope.row.supplier && scope.row.supplier.name) || scope.row.supplierName || "--" }}
          </template>
        </el-table-column>
        <el-table-column label="制单人" min-width="90" align="center" header-align="center" show-overflow-tooltip resizable>
          <template slot-scope="scope">
            {{ displayUser(scope.row.creater, scope.row.createrName) }}
          </template>
        </el-table-column>
        <el-table-column label="制单日期" prop="billDate" min-width="110" align="center" header-align="center" show-overflow-tooltip resizable>
          <template slot-scope="scope">
            {{ scope.row.billDate ? parseTime(scope.row.billDate, "{y}-{m}-{d}") : "--" }}
          </template>
        </el-table-column>
        <el-table-column label="发票号码" prop="invoiceNumber" min-width="120" align="center" header-align="center" show-overflow-tooltip resizable>
          <template slot-scope="scope">{{ scope.row.invoiceNumber || "--" }}</template>
        </el-table-column>
        <el-table-column label="发票日期" prop="invoiceTime" min-width="110" align="center" header-align="center" show-overflow-tooltip resizable>
          <template slot-scope="scope">
            {{ scope.row.invoiceTime ? parseTime(scope.row.invoiceTime, "{y}-{m}-{d}") : "--" }}
          </template>
        </el-table-column>
        <el-table-column label="发票金额" prop="invoiceAmount" min-width="110" align="center" header-align="center" show-overflow-tooltip resizable>
          <template slot-scope="scope">
            <span v-if="scope.row.invoiceAmount != null && scope.row.invoiceAmount !== ''">{{ scope.row.invoiceAmount | formatCurrency }}</span>
            <span v-else>--</span>
          </template>
        </el-table-column>
        <el-table-column label="总金额" prop="totalAmount" min-width="110" align="center" header-align="center" show-overflow-tooltip resizable>
          <template slot-scope="scope">
            <span v-if="scope.row.totalAmount != null && scope.row.totalAmount !== ''">{{ scope.row.totalAmount | formatCurrency }}</span>
            <span v-else>--</span>
          </template>
        </el-table-column>
        <el-table-column label="审核人" min-width="90" align="center" header-align="center" show-overflow-tooltip resizable>
          <template slot-scope="scope">
            {{ displayUser(scope.row.auditPerson || scope.row.auditor, scope.row.auditByNickName || scope.row.auditByUserName || scope.row.auditBy) }}
          </template>
        </el-table-column>
        <el-table-column label="审核日期" prop="auditDate" min-width="110" align="center" header-align="center" show-overflow-tooltip resizable>
          <template slot-scope="scope">
            {{ scope.row.auditDate ? parseTime(scope.row.auditDate, "{y}-{m}-{d}") : "--" }}
          </template>
        </el-table-column>
        <el-table-column label="状态" prop="billStatus" min-width="90" align="center" header-align="center" show-overflow-tooltip resizable>
          <template slot-scope="scope">
            <dict-tag v-if="dict.type.biz_status" :options="dict.type.biz_status" :value="scope.row.billStatus" />
            <span v-else>{{ scope.row.billStatus != null ? scope.row.billStatus : "--" }}</span>
          </template>
        </el-table-column>
        <el-table-column label="复核人" min-width="90" align="center" header-align="center" show-overflow-tooltip resizable>
          <template slot-scope="scope">
            {{ displayUser(scope.row.reviewPerson || scope.row.reviewer, scope.row.reviewByName || scope.row.reviewByNickName || scope.row.reviewerName || scope.row.reviewBy) }}
          </template>
        </el-table-column>
        <el-table-column label="复核日期" min-width="110" align="center" header-align="center" show-overflow-tooltip resizable>
          <template slot-scope="scope">
            {{ formatMaybeDate(scope.row.reviewDate || scope.row.reviewTime) }}
          </template>
        </el-table-column>
        <el-table-column label="复核状态" min-width="100" align="center" header-align="center" show-overflow-tooltip resizable>
          <template slot-scope="scope">
            {{ displayReviewStatus(scope.row) }}
          </template>
        </el-table-column>
        <el-table-column label="备注" prop="remark" min-width="140" align="left" header-align="center" show-overflow-tooltip resizable>
          <template slot-scope="scope">{{ scope.row.remark || "--" }}</template>
        </el-table-column>
        <el-table-column label="操作" align="center" header-align="center" width="90" class-name="apply-action-col small-padding fixed-width">
          <template slot-scope="scope">
            <el-button size="mini" type="text" icon="el-icon-view" @click.stop="handleView(scope.row)">查看</el-button>
          </template>
        </el-table-column>
      </el-table>

      <div class="apply-pagination-wrap" ref="paginationWrap">
        <pagination
          :total="total"
          :page.sync="queryParams.pageNum"
          :limit.sync="queryParams.pageSize"
          @pagination="getList"
        />
      </div>
    </div>

    <InvoiceEntryDetailDialog v-if="detailDialogVisible" />
    <InvoiceEntryInvoiceDialog v-if="invoiceDialogVisible && !viewMode" />
  </div>
</template>

<script>
import SelectWarehouse from "@/components/SelectModel/SelectWarehouse";
import SelectSupplier from "@/components/SelectModel/SelectSupplier";
import RightToolbar from "@/components/RightToolbar";
import { listWarehouse, getInWarehouse, updateWarehouse } from "@/api/warehouse/warehouse";
import { parseTime } from "@/utils/ruoyi";
import Pagination from "@/components/Pagination";

export default {
  name: "InvoiceEntry",
  dicts: ["biz_status"],
  components: {
    SelectWarehouse,
    SelectSupplier,
    RightToolbar,
    Pagination,
    InvoiceEntryDetailDialog: () => import("./components/InvoiceEntryDetailDialog"),
    InvoiceEntryInvoiceDialog: () => import("./components/InvoiceEntryInvoiceDialog")
  },
  data() {
    return {
      loading: false,
      showSearch: true,
      mainTableHeight: 400,
      searchForm: {
        warehouseId: null,
        supplierId: null,
        billNo: "",
        invoiceNumber: "",
        beginDate: "",
        endDate: "",
        reviewStatus: "未复核"
      },
      queryParams: {
        pageNum: 1,
        pageSize: 10
      },
      tableData: [],
      total: 0,
      selectedRows: [],
      reviewing: false,
      invoiceDialogVisible: false,
      detailDialogVisible: false,
      viewMode: false,
      invoiceForm: {
        id: null,
        billNo: "",
        invoiceNumber: "",
        invoiceAmount: null,
        invoiceTime: null
      },
      detailForm: {
        id: null,
        billNo: "",
        supplierName: "",
        warehouseName: "",
        createrName: "",
        billDate: "",
        totalAmount: "",
        invoiceNumber: "",
        invoiceAmount: "",
        invoiceTime: "",
        stkIoBillEntryList: []
      },
      invoiceRules: {
        invoiceNumber: [{ required: true, message: "请输入发票号", trigger: "blur" }],
        invoiceTime: [{ required: true, message: "请选择发票日期", trigger: "change" }]
      }
    };
  },
  watch: {
    showSearch() {
      this.$nextTick(() => this.updateMainTableHeight());
    },
    detailDialogVisible() {
      this.$nextTick(() => this.updateMainTableHeight());
    },
    invoiceDialogVisible() {
      this.$nextTick(() => this.updateMainTableHeight());
    }
  },
  mounted() {
    this.$nextTick(() => {
      this.updateMainTableHeight();
      setTimeout(() => this.updateMainTableHeight(), 80);
      requestAnimationFrame(() => this.getList());
    });
    window.addEventListener("resize", this.updateMainTableHeight);
  },
  activated() {
    this.$nextTick(() => this.updateMainTableHeight());
  },
  beforeDestroy() {
    window.removeEventListener("resize", this.updateMainTableHeight);
  },
  methods: {
    parseTime,
    sortByNested(a, b, path) {
      const getVal = (obj) => {
        if (!obj) return "";
        const keys = path.split(".");
        let v = obj;
        for (const k of keys) {
          v = v && v[k];
        }
        if (v == null && path === "supplier.name") {
          v = obj.supplierName;
        }
        return v != null ? String(v) : "";
      };
      const va = getVal(a);
      const vb = getVal(b);
      if (va < vb) return -1;
      if (va > vb) return 1;
      return 0;
    },
    updateMainTableHeight() {
      const panel = this.$refs.tablePanel;
      const pagWrap = this.$refs.paginationWrap;
      if (!panel || !panel.getBoundingClientRect) return;
      const panelH = panel.clientHeight || panel.getBoundingClientRect().height;
      if (!panelH) return;
      const pagH = Math.max((pagWrap && (pagWrap.offsetHeight || pagWrap.getBoundingClientRect().height)) || 0, 44);
      const height = Math.max(200, Math.floor(panelH - pagH));
      if (Math.abs(this.mainTableHeight - height) >= 2) {
        this.mainTableHeight = height;
      }
      this.$nextTick(() => {
        const table = this.$refs.applyMainTable;
        if (table && table.doLayout) table.doLayout();
      });
    },
    applyMainRowClassName({ row }) {
      if (!row || !row.id) return "";
      const hit = (this.selectedRows || []).some((r) => r && r.id === row.id);
      return hit ? "apply-row-selected" : "";
    },
    displayUser(person, fallback) {
      if (person && person.nickName) return person.nickName;
      if (person && person.userName) return person.userName;
      if (fallback) return fallback;
      return "--";
    },
    formatMaybeDate(val) {
      if (!val) return "--";
      return parseTime(val, "{y}-{m}-{d}") || "--";
    },
    displayReviewStatus(row) {
      if (!row) return "--";
      if (row.reviewStatus === 1 || row.reviewStatus === "1" || row.reviewStatus === "已复核") return "已复核";
      if (row.reviewStatus === 0 || row.reviewStatus === "0" || row.reviewStatus === "未复核") return "未复核";
      if (row.reviewDate || row.reviewTime || row.reviewBy || row.reviewPerson || row.reviewer) return "已复核";
      return "未复核";
    },
    formatAmount(val) {
      const n = Number(val);
      if (Number.isNaN(n)) return "--";
      return n.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    },
    onSearch() {
      this.queryParams.pageNum = 1;
      this.getList();
    },
    resetQuery() {
      this.searchForm = {
        warehouseId: null,
        supplierId: null,
        billNo: "",
        invoiceNumber: "",
        beginDate: "",
        endDate: "",
        reviewStatus: "未复核"
      };
      this.queryParams.pageNum = 1;
      this.getList();
    },
    getList() {
      this.loading = true;
      const params = {
        ...this.queryParams,
        billType: "101",
        billStatus: 2,
        warehouseId: this.searchForm.warehouseId || undefined,
        supplierId: this.searchForm.supplierId || undefined,
        billNo: this.searchForm.billNo || undefined,
        invoiceNumber: this.searchForm.invoiceNumber || undefined,
        beginDate: this.searchForm.beginDate || undefined,
        endDate: this.searchForm.endDate ? this.searchForm.endDate + " 23:59:59" : undefined
      };
      listWarehouse(params)
        .then((response) => {
          let rows = (response.rows || []).filter((r) => String(r.billStatus) === "2");
          if (this.searchForm.reviewStatus === "已复核") {
            rows = rows.filter((r) => this.displayReviewStatus(r) === "已复核");
          } else if (this.searchForm.reviewStatus === "未复核") {
            rows = rows.filter((r) => this.displayReviewStatus(r) === "未复核");
          }
          this.tableData = rows;
          this.total = this.searchForm.reviewStatus ? rows.length : (response.total || 0);
          this.loading = false;
          this.$nextTick(() => this.updateMainTableHeight());
        })
        .catch((error) => {
          console.error("查询入库单列表失败:", error);
          this.$modal.msgError("查询失败");
          this.loading = false;
        });
    },
    handleSelectionChange(selection) {
      this.selectedRows = selection || [];
    },
    handleMainRowDblclick(row, column) {
      if (!row || !this.$refs.applyMainTable) return;
      const type = column && column.type;
      const label = column && column.label;
      if (type === "selection" || label === "操作") return;
      this.$refs.applyMainTable.toggleRowSelection(row);
    },
    hasInvoiceInfo(row) {
      if (!row) return false;
      const number = row.invoiceNumber != null ? String(row.invoiceNumber).trim() : "";
      const amount = row.invoiceAmount != null ? String(row.invoiceAmount).trim() : "";
      const date = row.invoiceTime != null ? String(row.invoiceTime).trim() : "";
      return number !== "" && amount !== "" && date !== "";
    },
    handleView(row) {
      getInWarehouse(row.id)
        .then((response) => {
          const data = response.data || {};
          const entryList = (data.stkIoBillEntryList || []).map((item) => ({
            ...item,
            materialCode: (item.material && item.material.code) || item.materialCode || "--",
            materialName: (item.material && item.material.name) || item.materialName || "--",
            materialSpeci: (item.material && item.material.speci) || item.materialSpeci || "--",
            materialModel: (item.material && item.material.model) || item.materialModel || "--",
            unitName: (item.material && item.material.fdUnit && item.material.fdUnit.unitName) || item.unitName || "--",
            factoryName: (item.material && item.material.fdFactory && item.material.fdFactory.factoryName) || item.factoryName || "--",
            supplierName: (item.material && item.material.supplier && item.material.supplier.name) || (item.supplier && item.supplier.name) || item.supplierName || "--",
            registerNo: (item.material && item.material.registerNo) || item.registerNo || "--",
            warehouseCategoryName: (item.material && item.material.fdWarehouseCategory && item.material.fdWarehouseCategory.warehouseCategoryName) || item.warehouseCategoryName || "--"
          }));
          this.detailForm = {
            id: data.id,
            billNo: data.billNo || "--",
            supplierName: (data.supplier && data.supplier.name) || data.supplierName || "--",
            warehouseName: (data.warehouse && data.warehouse.name) || data.warehouseName || "--",
            createrName: (data.creater && data.creater.nickName) || (data.creater && data.creater.userName) || data.createrName || "--",
            billDate: data.billDate ? parseTime(data.billDate, "{y}-{m}-{d}") : "--",
            totalAmount: data.totalAmount != null ? this.formatAmount(data.totalAmount) : "--",
            invoiceNumber: data.invoiceNumber || "--",
            invoiceAmount: data.invoiceAmount != null ? this.formatAmount(data.invoiceAmount) : "--",
            invoiceTime: data.invoiceTime ? parseTime(data.invoiceTime, "{y}-{m}-{d}") : "--",
            stkIoBillEntryList: entryList
          };
          this.detailDialogVisible = true;
        })
        .catch((error) => {
          console.error("获取入库单详情失败:", error);
          this.$modal.msgError("获取入库单详情失败");
        });
    },
    closeDetailView() {
      this.detailDialogVisible = false;
      this.detailForm = {
        id: null,
        billNo: "",
        supplierName: "",
        warehouseName: "",
        createrName: "",
        billDate: "",
        totalAmount: "",
        invoiceNumber: "",
        invoiceAmount: "",
        invoiceTime: "",
        stkIoBillEntryList: []
      };
    },
    onInvoiceSupplement() {
      if (this.selectedRows.length === 0) {
        this.$modal.msgWarning("请先选择要补录发票的入库单");
        return;
      }
      if (this.selectedRows.length > 1) {
        this.$modal.msgWarning("请只选择一条入库单进行发票补录");
        return;
      }
      const row = this.selectedRows[0];
      this.invoiceForm = {
        id: row.id,
        billNo: row.billNo,
        invoiceNumber: row.invoiceNumber || "",
        invoiceAmount: row.invoiceAmount || null,
        invoiceTime: row.invoiceTime || null
      };
      this.viewMode = false;
      this.invoiceDialogVisible = true;
    },
    submitInvoiceForm() {
      if (!this.invoiceForm.invoiceNumber) {
        this.$modal.msgWarning("请输入发票号");
        return;
      }
      if (!this.invoiceForm.invoiceTime) {
        this.$modal.msgWarning("请选择发票日期");
        return;
      }
      getInWarehouse(this.invoiceForm.id)
        .then((response) => {
          const formData = response.data || {};
          formData.invoiceNumber = this.invoiceForm.invoiceNumber;
          formData.invoiceAmount = this.invoiceForm.invoiceAmount;
          formData.invoiceTime = this.invoiceForm.invoiceTime;
          // 补录只改主表发票字段；不回传明细，避免已审核单被当成「改明细」拦截（与退货无关）
          formData.stkIoBillEntryList = null;
          return updateWarehouse(formData);
        })
        .then(() => {
          this.$modal.msgSuccess("发票补录成功");
          this.invoiceDialogVisible = false;
          this.viewMode = false;
          this.getList();
          this.selectedRows = [];
        })
        .catch((error) => {
          console.error("发票补录失败:", error);
          const msg = (error && (error.msg || error.message)) || "发票补录失败";
          this.$modal.msgError(msg);
        });
    },
    onReviewEntry() {
      const rows = this.selectedRows || [];
      if (!rows.length) {
        this.$modal.msgWarning("请先选择要复核入库的单据");
        return;
      }
      if (rows.some((row) => !this.hasInvoiceInfo(row))) {
        this.$modal.msgWarning("未补录发票信息");
        return;
      }
      const nickName = (this.$store.getters && this.$store.getters.nickName) || "";
      const userName = (this.$store.getters && this.$store.getters.name) || "";
      const reviewByName = nickName || userName;
      const reviewDate = parseTime(new Date(), "{y}-{m}-{d} {h}:{i}:{s}");
      this.reviewing = true;
      const tasks = rows.map((row) =>
        getInWarehouse(row.id).then((response) => {
          const formData = response.data || {};
          formData.stkIoBillEntryList = null;
          formData.reviewStatus = 1;
          formData.reviewBy = userName;
          formData.reviewByName = reviewByName;
          formData.reviewDate = reviewDate;
          return updateWarehouse(formData);
        })
      );
      Promise.all(tasks)
        .then(() => {
          this.$modal.msgSuccess("复核入库成功");
          if (this.$refs.applyMainTable) this.$refs.applyMainTable.clearSelection();
          this.selectedRows = [];
          this.getList();
        })
        .catch((error) => {
          console.error("复核入库失败:", error);
          const msg = (error && (error.msg || error.message)) || "复核入库失败";
          this.$modal.msgError(msg);
        })
        .finally(() => {
          this.reviewing = false;
        });
    },
    onUploadPlatform() {
      this.$message.info("上传供应链平台功能待完善");
    },
    onExport() {
      this.$message.info("导出功能待完善");
    }
  }
};
</script>

<style lang="scss">
/* 日期检索框缩短（覆盖全局 apply-query-date 200px） */
html body .app-container.invoice-entry-page .list-query-panel .el-form .apply-query-date.el-date-editor {
  width: 140px !important;
}

/* 仓库 / 供应商：表头居中，明细左对齐（覆盖 body .cell 的 justify-content:center） */
html body .app-container.invoice-entry-page .apply-main-table td.apply-col-warehouse.el-table__cell > .cell,
html body .app-container.invoice-entry-page .apply-main-table .el-table__body td.apply-col-warehouse > .cell,
html body .app-container.invoice-entry-page .apply-main-table td.apply-col-supplier.el-table__cell > .cell,
html body .app-container.invoice-entry-page .apply-main-table .el-table__body td.apply-col-supplier > .cell,
html body .app-container.invoice-entry-page .apply-main-table td.apply-col-billno.el-table__cell > .cell,
html body .app-container.invoice-entry-page .apply-main-table .el-table__body td.apply-col-billno > .cell {
  justify-content: flex-start !important;
  text-align: left !important;
}
html body .app-container.invoice-entry-page .apply-main-table th.apply-col-warehouse .cell,
html body .app-container.invoice-entry-page .apply-main-table th.apply-col-supplier .cell,
html body .app-container.invoice-entry-page .apply-main-table th.apply-col-billno .cell {
  justify-content: center !important;
  text-align: center !important;
}
html body .app-container.invoice-entry-page .apply-main-table td.apply-action-col .el-button--text {
  color: #2563eb;
  padding: 0 4px;
}
</style>
