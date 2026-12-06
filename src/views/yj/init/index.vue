<template>
  <div class="app-container list-page inventory-management yj-init-page">
    <div class="form-fields-container list-query-panel">
      <el-form :inline="true" :model="searchForm" class="query-form" size="small">
        <el-row :gutter="16" class="query-row-first">
          <el-col :span="24" class="query-row-first-inner">
            <div class="query-select-wrapper more-search-select-wrap apply-query-field">
              <SelectWarehouse v-model="searchForm.warehouseId" placeholder="仓库" />
            </div>
            <el-input
              v-model="hospitalName"
              disabled
              placeholder="正在加载组织机构医院…"
              class="apply-query-input apply-query-field query-input-hospital"
            />
            <div class="query-actions">
              <el-button type="primary" size="small" icon="el-icon-search" class="spd-btn spd-btn--primary" @click="onSearch">搜索</el-button>
              <el-button size="small" icon="el-icon-refresh" class="spd-btn spd-btn--secondary" @click="resetQuery">重置</el-button>
            </div>
          </el-col>
        </el-row>

        <el-row :gutter="16" class="query-row-second">
          <el-col :span="24" class="query-row-second-inner">
            <el-form-item label="期间" class="query-item-inline query-item-date-range query-date-range-form-item">
              <el-date-picker
                v-model="searchForm.period"
                type="daterange"
                range-separator="至"
                start-placeholder="开始日期"
                end-placeholder="结束日期"
                value-format="yyyy-MM-dd"
                class="query-date-picker apply-query-daterange"
              />
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>
    </div>

    <el-row :gutter="0" class="mb8 list-toolbar">
      <div class="list-toolbar-left">
        <el-button type="primary" size="small" class="spd-btn spd-btn--primary" @click="onInitialize">初始化</el-button>
        <el-button type="primary" size="small" class="spd-btn spd-btn--primary" @click="onMonthEndProcessing">月结处理</el-button>
        <el-button size="small" class="spd-btn spd-btn--secondary" @click="onClearMonthEnd">清除月结</el-button>
      </div>
    </el-row>

    <el-table :data="tableData" border stripe style="width: 100%">
      <el-table-column prop="category" label="分类" align="center" />
      <el-table-column prop="initialAmount" label="期初金额" align="center" />
      <el-table-column prop="inAmount" label="进项金额" align="center" />
      <el-table-column prop="outAmount" label="出项金额" align="center" />
      <el-table-column prop="balanceAmount" label="结存金额" align="center" />
      <el-table-column prop="surplusAmount" label="盘盈金额" align="center" />
      <el-table-column prop="shortageAmount" label="盘亏金额" align="center" />
      <el-table-column prop="physicalBalance" label="结存实物金额" align="center" />
    </el-table>
  </div>
</template>

<script>
import { getConfigKey } from "@/api/system/config";
import SelectWarehouse from "@/components/SelectModel/SelectWarehouse";

export default {
  name: "YjInit",
  components: { SelectWarehouse },
  data() {
    return {
      hospitalName: "",
      searchForm: {
        warehouseId: null,
        period: []
      },
      tableData: [
        {
          category: "低值易耗品",
          initialAmount: "0",
          inAmount: "84129",
          outAmount: "608",
          balanceAmount: "83521",
          surplusAmount: "0",
          shortageAmount: "0",
          physicalBalance: "83521"
        },
        {
          category: "卫生材料",
          initialAmount: "1618191.26",
          inAmount: "358439.2",
          outAmount: "106395.2",
          balanceAmount: "1870235.26",
          surplusAmount: "0",
          shortageAmount: "0",
          physicalBalance: "1870235.26"
        },
        {
          category: "其他耗材",
          initialAmount: "0",
          inAmount: "0",
          outAmount: "0",
          balanceAmount: "0",
          surplusAmount: "0",
          shortageAmount: "0",
          physicalBalance: "0"
        },
        {
          category: "应急物资",
          initialAmount: "0",
          inAmount: "0",
          outAmount: "0",
          balanceAmount: "0",
          surplusAmount: "0",
          shortageAmount: "0",
          physicalBalance: "0"
        }
      ]
    };
  },
  created() {
    this.initPeriod();
    this.loadHospitalName();
  },
  methods: {
    initPeriod() {
      const end = new Date();
      const start = new Date(end.getFullYear(), end.getMonth(), 1);
      const fmt = (d) => {
        const y = d.getFullYear();
        const m = String(d.getMonth() + 1).padStart(2, "0");
        const day = String(d.getDate()).padStart(2, "0");
        return `${y}-${m}-${day}`;
      };
      this.searchForm.period = [fmt(start), fmt(end)];
    },
    /** 组织机构内医院名称：与参数设置 sys.hospital.name 一致（用户管理/打印设置等同源） */
    loadHospitalName() {
      getConfigKey("sys.hospital.name")
        .then((res) => {
          if (!res) {
            this.hospitalName = "";
            return;
          }
          const v = res.msg != null ? res.msg : res.data;
          this.hospitalName =
            v != null && String(v).trim() !== "" ? String(v).trim() : "";
        })
        .catch(() => {
          this.hospitalName = "";
        });
    },
    onSearch() {
      console.log("查询功能触发", {
        hospitalName: this.hospitalName,
        warehouseId: this.searchForm.warehouseId,
        period: this.searchForm.period
      });
    },
    resetQuery() {
      this.searchForm.warehouseId = null;
      this.initPeriod();
      this.onSearch();
    },
    onInitialize() {
      console.log("初始化功能触发");
    },
    onMonthEndProcessing() {
      console.log("月结处理功能触发");
    },
    onClearMonthEnd() {
      console.log("清除月结功能触发");
    }
  }
};
</script>

<style scoped>
.yj-init-page.inventory-management {
  padding: 8px 14px;
}

.yj-init-page .list-query-panel {
  margin-top: 0;
  margin-bottom: 4px;
}

.yj-init-page .list-query-panel .el-form .query-row-first {
  margin-bottom: 10px;
}

.yj-init-page .list-query-panel .el-form .query-row-first-inner {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  width: 100%;
}

.yj-init-page .list-query-panel .el-form .apply-query-field,
.yj-init-page .list-query-panel .el-form .query-row-first-inner .apply-query-input {
  width: 170px;
  flex-shrink: 0;
}

.yj-init-page .list-query-panel .el-form .query-input-hospital {
  width: 240px;
}

.yj-init-page .list-query-panel .el-form .query-row-first-inner .more-search-select-wrap.apply-query-field > * {
  width: 100%;
}

.yj-init-page .list-query-panel .el-form .query-row-first-inner .query-actions {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

.yj-init-page .list-query-panel .el-form .query-row-first-inner .query-actions .el-button + .el-button {
  margin-left: 0;
}

.yj-init-page .list-query-panel .el-form .query-row-second {
  margin-bottom: 0;
}

.yj-init-page .list-query-panel .el-form .query-row-second-inner {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 12px;
}

.yj-init-page .list-query-panel .el-form .query-row-second-inner .query-item-inline {
  display: inline-flex !important;
  width: auto !important;
  margin-right: 0 !important;
  margin-bottom: 0 !important;
  flex: 0 0 auto;
}

.yj-init-page .list-query-panel .el-form .apply-query-daterange.el-date-editor {
  width: 280px;
}
</style>
