<template>
  <el-dialog
    title="选择退库科室"
    :visible.sync="tkRefDeptDialogVisible"
    append-to-body
    width="420px"
    :close-on-click-modal="false"
    @close="handleTkRefDeptDialogClose"
  >
    <p style="margin: 0 0 12px; color: #606266; font-size: 13px;">
      所选出库单未填写科室，请指定本次退库的科室（确定后写入表头并带入明细；取消则不引用）。
    </p>
    <el-form label-width="80px" size="small">
      <el-form-item label="退库科室" required>
        <SelectDepartment ref="tkRefDeptSelect" v-model="tkRefDeptTempId" />
      </el-form-item>
    </el-form>
    <span slot="footer" class="dialog-footer">
      <el-button size="small" class="spd-btn spd-btn--secondary" @click="cancelTkRefDeptPick">取 消</el-button>
      <el-button type="primary" size="small" class="spd-btn spd-btn--primary" @click="confirmTkRefDept">确 定</el-button>
    </span>
  </el-dialog>
</template>

<script>
import { createHostProxyMixin } from '@/mixins/hostProxyMixin'
import SelectDepartment from '@/components/SelectModel/SelectDepartment'

export default {
  name: 'RefundDepotApplyDeptDialog',
  mixins: [createHostProxyMixin(vm => vm.$options && vm.$options.name === 'RefundDepotApply' && vm.tkRefDeptDialogVisible !== undefined)],
  components: { SelectDepartment },
  inheritAttrs: false
}
</script>
